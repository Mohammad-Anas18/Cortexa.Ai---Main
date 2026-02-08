#!/usr/bin/env node

/**
 * Agentic System - Deployment Verification Script
 * 
 * Usage: npx ts-node verify-agentic-setup.ts
 * 
 * This script verifies that all components of the agentic system
 * are properly configured and connected.
 */

import axios from "axios";

interface VerificationResult {
  name: string;
  status: "✅" | "⚠️" | "❌";
  message: string;
  details?: string;
}

const results: VerificationResult[] = [];

async function checkEnvVariables() {
  const required = [
    "MONGODB_URI",
    "OPENAI_API_KEY",
    "AI_ORCHESTRATOR_URL",
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length === 0) {
    results.push({
      name: "Environment Variables",
      status: "✅",
      message: "All required variables configured",
    });
  } else {
    results.push({
      name: "Environment Variables",
      status: "❌",
      message: `Missing: ${missing.join(", ")}`,
      details: "Add these to your .env file",
    });
  }
}

async function checkBackendConnection() {
  try {
    const response = await axios.get("http://localhost:3000/api/health", {
      timeout: 5000,
    });

    if (response.status === 200) {
      results.push({
        name: "Backend Service (Port 3000)",
        status: "✅",
        message: "Connected and responding",
      });
    }
  } catch (error: any) {
    results.push({
      name: "Backend Service (Port 3000)",
      status: "❌",
      message: "Not responding",
      details: error.code === "ECONNREFUSED" 
        ? "Run: npm run dev:server"
        : error.message,
    });
  }
}

async function checkFrontendConnection() {
  try {
    const response = await axios.get("http://localhost:5173/", {
      timeout: 5000,
    });

    if (response.status === 200) {
      results.push({
        name: "Frontend Service (Port 5173)",
        status: "✅",
        message: "Vite dev server running",
      });
    }
  } catch (error: any) {
    results.push({
      name: "Frontend Service (Port 5173)",
      status: "⚠️",
      message: "Not responding (may be normal if not started)",
      details: "Run: npm run dev",
    });
  }
}

async function checkAIService() {
  try {
    const response = await axios.get(
      `${process.env.AI_ORCHESTRATOR_URL}/docs`,
      { timeout: 5000 }
    );

    if (response.status === 200) {
      results.push({
        name: "AI Orchestrator Service (Port 8000)",
        status: "✅",
        message: "Running and accessible",
      });
    }
  } catch (error: any) {
    results.push({
      name: "AI Orchestrator Service (Port 8000)",
      status: "❌",
      message: "Not responding",
      details: `Run: cd ai_orchestrator && python main.py`,
    });
  }
}

async function checkOpenAIKey() {
  const key = process.env.OPENAI_API_KEY;

  if (!key) {
    results.push({
      name: "OpenAI API Key",
      status: "❌",
      message: "Not configured",
      details: "Get key from https://platform.openai.com/account/api-keys",
    });
    return;
  }

  if (key.startsWith("sk-")) {
    results.push({
      name: "OpenAI API Key",
      status: "✅",
      message: "Format looks correct",
      details: "Not tested against API (quota/network limits)",
    });
  } else {
    results.push({
      name: "OpenAI API Key",
      status: "⚠️",
      message: "Key format suspicious",
      details: "Should start with 'sk-'",
    });
  }
}

async function checkDatabaseConnection() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    results.push({
      name: "MongoDB Connection",
      status: "❌",
      message: "URI not configured",
      details: "Set MONGODB_URI in .env file",
    });
    return;
  }

  if (uri.includes("localhost") || uri.includes("127.0.0.1")) {
    results.push({
      name: "MongoDB Connection",
      status: "⚠️",
      message: "Local MongoDB configured",
      details: "Ensure MongoDB is running: mongod",
    });
  } else if (uri.includes("atlas")) {
    results.push({
      name: "MongoDB Connection",
      status: "⚠️",
      message: "Atlas cluster configured",
      details: "Verify credentials and network access",
    });
  } else {
    results.push({
      name: "MongoDB Connection",
      status: "⚠️",
      message: "Custom MongoDB URI",
      details: "Ensure it's accessible",
    });
  }
}

async function checkFileStructure() {
  const fs = require("fs");
  const path = require("path");

  const requiredFiles = [
    "src/features/project/components/MissionCreationDialog.tsx",
    "src/features/chat/pages/AdvancedChat.tsx",
    "server/routes/missions.ts",
    "server/routes/advanced-chat.ts",
    "ai_orchestrator/graphs/mission_analysis_graph.py",
    "src/shared/lib/agentic-api.ts",
    "src/types/agentic.types.ts",
  ];

  const missing = requiredFiles.filter(
    (file) => !fs.existsSync(path.join(process.cwd(), file))
  );

  if (missing.length === 0) {
    results.push({
      name: "Project File Structure",
      status: "✅",
      message: "All required files present",
    });
  } else {
    results.push({
      name: "Project File Structure",
      status: "⚠️",
      message: `${missing.length} file(s) not found`,
      details: missing.join(", "),
    });
  }
}

function printResults() {
  console.log("\n");
  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log("║        AGENTIC SYSTEM - DEPLOYMENT VERIFICATION            ║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  console.log("");

  results.forEach((result) => {
    console.log(`${result.status} ${result.name}`);
    console.log(`   → ${result.message}`);

    if (result.details) {
      console.log(`   ℹ️  ${result.details}`);
    }

    console.log("");
  });

  const failed = results.filter((r) => r.status === "❌").length;
  const warnings = results.filter((r) => r.status === "⚠️").length;
  const passed = results.filter((r) => r.status === "✅").length;

  console.log("╔════════════════════════════════════════════════════════════╗");
  console.log(`║ ✅ Passed: ${passed} | ⚠️  Warnings: ${warnings} | ❌ Failed: ${failed}`.padEnd(61) + "║");
  console.log("╚════════════════════════════════════════════════════════════╝");
  console.log("");

  if (failed === 0 && warnings === 0) {
    console.log("🎉 All systems ready! You're good to go!\n");
    console.log("Next steps:");
    console.log("1. Open http://localhost:5173 in your browser");
    console.log("2. Create a new mission");
    console.log("3. Watch the AI analyze and propose your team\n");
  } else if (failed === 0) {
    console.log("⚠️  System mostly ready but has some configuration needs.\n");
  } else {
    console.log("❌ There are critical issues blocking deployment.\n");
    console.log("Fix the ❌ items before proceeding.\n");
  }
}

async function runVerification() {
  console.log("⏳ Verifying agentic system setup...\n");

  try {
    await checkEnvVariables();
    await checkFileStructure();
    await checkOpenAIKey();
    await checkDatabaseConnection();
    await checkBackendConnection();
    await checkFrontendConnection();
    await checkAIService();

    printResults();

    // Exit with error if critical items failed
    const failed = results.filter((r) => r.status === "❌").length;
    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error("Verification error:", error);
    process.exit(1);
  }
}

runVerification();
