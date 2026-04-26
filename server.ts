import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import os from "os";
import si from "systeminformation";
import cors from "cors";
import axios from "axios";

// --- Types ---
interface HardwareSpecs {
    cpus: number;
    memoryTotal: number;
    memoryFree: number;
    gpus: any[];
    tier: "ULTRA" | "HIGH" | "MID" | "LOW";
    tierName?: string;
}

interface DownloadRequest {
    id: string;
    modelId: string;
    tier: string;
    status: "pending" | "approved" | "denied" | "downloading" | "completed";
    estDisk?: string;
    estVram?: string;
}

// --- Configuration ---
const PORT = 3000;
const LM_STUDIO_URL = process.env.LM_STUDIO_URL || "http://127.0.0.1:1234/v1";

const app = express();
app.use(cors());
app.use(express.json());

// In-memory state
let pendingDownloads: DownloadRequest[] = [];
let hardwareCache: HardwareSpecs = {
    cpus: 4,
    memoryTotal: 16,
    memoryFree: 8,
    gpus: [],
    tier: "MID"
};

// Start detection in background on startup
detectHardware().then(specs => {
    hardwareCache = specs;
});

// --- Hardware Detection Logic ---
async function detectHardware(): Promise<HardwareSpecs> {
    try {
        console.log("[Router] Detecting hardware specs...");
        
        // Use a Promise.all with individual try/catch to prevent one failure from blocking all
        const [mem, cpu, graphics] = await Promise.all([
            si.mem().catch(e => { console.error("Mem error", e); return { total: 16 * 1024**3, free: 8 * 1024**3 }; }),
            si.cpu().catch(e => { console.error("CPU error", e); return { cores: 8 }; }),
            si.graphics().catch(e => { console.error("Graphics error", e); return { controllers: [] }; })
        ]);
        
        const vramMB = (graphics as any).controllers?.reduce((acc: number, g: any) => acc + (g.vram || 0), 0) || 0;
        const ramGB = (mem.total || 16 * 1024**3) / (1024 ** 3);

        let tier: HardwareSpecs["tier"] = "LOW";
        if (vramMB > 12000 || ramGB > 64) tier = "ULTRA";
        else if (vramMB > 8000 || ramGB > 32) tier = "HIGH";
        else if (vramMB > 4000 || ramGB > 16) tier = "MID";

        console.log(`[Router] Hardware detected: ${tier} Tier (${ramGB.toFixed(1)}GB RAM, ${vramMB}MB VRAM)`);

        return {
            cpus: cpu.cores || 1,
            memoryTotal: ramGB,
            memoryFree: (mem.free || 0) / (1024 ** 3),
            gpus: (graphics as any).controllers || [],
            tier
        };
    } catch (error) {
        console.error("[Router] Fatal hardware detection error, using defaults", error);
        return {
            cpus: 4,
            memoryTotal: 16,
            memoryFree: 8,
            gpus: [],
            tier: "MID"
        };
    }
}

// --- Strategy Logic ---
function getModelStrategy(intent: string, hw: HardwareSpecs) {
    const tier = hw.tier;
    
    const strategyMap: Record<string, any> = {
        ULTRA: {
            tierName: "70B-GPU-Native",
            coding: "deepseek-ai/DeepSeek-Coder-V2-Lite-Instruct",
            reasoning: "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
            general: "meta-llama/Llama-3.1-70B-Instruct",
            disk: "45 GB",
            vram: "48 GB"
        },
        HIGH: {
            tierName: "32B-GPU-Turbo",
            coding: "Qwen/Qwen2.5-Coder-32B-Instruct",
            reasoning: "deepseek-ai/DeepSeek-R1-Distill-Qwen-14B",
            general: "Qwen/Qwen2.5-32B-Instruct",
            disk: "22 GB",
            vram: "24 GB"
        },
        MID: {
            tierName: "8B-GPU-Optimized",
            coding: "meta-llama/Llama-3.1-8B-Instruct",
            reasoning: "deepseek-ai/DeepSeek-R1-Distill-Llama-8B",
            general: "meta-llama/Llama-3.1-8B-Instruct",
            disk: "5.5 GB",
            vram: "8 GB"
        },
        LOW: {
            tierName: "3B-CPU-Fallback",
            coding: "Qwen/Qwen2.5-Coder-3B-Instruct",
            reasoning: "microsoft/Phi-3.5-mini-instruct",
            general: "microsoft/Phi-3.5-mini-instruct",
            disk: "2.2 GB",
            vram: "4 GB"
        }
    };

    return strategyMap[tier] || strategyMap.MID;
}

// --- Routes ---

// 0. Health Check
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 1. Hardware Info
app.get("/api/hardware", (req, res) => {
    const strategy = getModelStrategy("general", hardwareCache);
    res.json({ ...hardwareCache, tierName: strategy.tierName });
});

// 2. Pending Downloads
app.get("/api/downloads", (req, res) => {
    res.json(pendingDownloads);
});

// 3. Approve Download
app.post("/api/downloads/:id/approve", async (req, res) => {
    const download = pendingDownloads.find(d => d.id === req.params.id);
    if (!download) return res.status(404).send("Request not found");
    
    download.status = "approved";
    // In a real plugin, this would trigger client.system.models.download()
    console.log(`[Router] User APPROVED download for: ${download.modelId}`);
    
    // Simulate progression
    setTimeout(() => { download.status = "downloading"; }, 1000);
    setTimeout(() => { download.status = "completed"; }, 10000);
    
    res.json(download);
});

// 4. Deny Download
app.post("/api/downloads/:id/deny", (req, res) => {
    const download = pendingDownloads.find(d => d.id === req.params.id);
    if (download) download.status = "denied";
    res.json({ status: "ok" });
});

// 5. Main AI Routing Proxy (OpenAI compatible)
app.post("/v1/chat/completions", async (req, res) => {
    const { messages, model: requestedModel } = req.body;
    const lastPrompt = messages[messages.length - 1].content.toLowerCase();

    // Heuristic Routing
    let intent = "general";
    if (lastPrompt.includes("code") || lastPrompt.includes("script")) intent = "coding";
    if (lastPrompt.includes("think") || lastPrompt.includes("math")) intent = "reasoning";

    console.log(`[Router] Intent detected: ${intent}`);
    
    // Caveman Protocol Integration
    const cavemanEnabled = req.headers['x-caveman-protocol'] === 'true';
    const cavemanIntensity = req.headers['x-caveman-intensity'] || 'ouga';

    if (cavemanEnabled) {
        console.log(`[Router] 🪨 Caveman Protocol Active (${cavemanIntensity})`);
        let cavemanInstruction = "Respond very concisely.";
        if (cavemanIntensity === 'med') cavemanInstruction = "Be extremely brief. Use lists or one-liners.";
        if (cavemanIntensity === 'ouga') cavemanInstruction = "Talk like a caveman. Use minimal words. Simple grammar only. No filler.";
        
        messages.unshift({
            role: "system",
            content: cavemanInstruction
        });
    }

    const strategy = getModelStrategy(intent, hardwareCache);
    const suggestedModelId = (strategy as any)[intent] || strategy.general;

    // Check for "Expert" models
    // If we're not using the suggested model, and it's not downloaded (simulation), suggest it
    if (!requestedModel.includes(suggestedModelId.split('/').pop())) {
        const existingDownload = pendingDownloads.find(d => d.modelId === suggestedModelId);
        if (!existingDownload) {
            const newRequest: DownloadRequest = {
                id: Math.random().toString(36).substr(2, 9),
                modelId: suggestedModelId,
                tier: strategy.tierName,
                status: "pending",
                estDisk: strategy.disk,
                estVram: strategy.vram
            };
            pendingDownloads.push(newRequest);
            console.log(`[Router] 🚨 Suggested granular download: ${suggestedModelId} (${strategy.tierName})`);
        }
    }

    // Proxy request to LM Studio
    try {
        const response = await axios.post(`${LM_STUDIO_URL}/chat/completions`, req.body, {
            headers: { "Content-Type": "application/json" }
        });
        res.json(response.data);
    } catch (error: any) {
        res.status(502).json({ error: "LM Studio connection failed. Ensure local server is ON." });
    }
});

// Catch-all for API routes to prevent falling through to Vite for missing endpoints
app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API endpoint ${req.path} not found` });
});

// 6. Vite Integration
async function startServer() {
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    } else {
        const distPath = path.join(process.cwd(), "dist");
        app.use(express.static(distPath));
        app.get("*", (req, res) => {
            res.sendFile(path.join(distPath, "index.html"));
        });
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`\n🚀 SYNAPSE ORCHESTRATOR active on http://localhost:${PORT}`);
    });
}

startServer();
