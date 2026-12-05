import mongoose from 'mongoose';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '../config/loadEnv.js';
import { connectDB } from '../config/db.js';
import {
  ensureDefaultCatalog,
  ensurePredefinedAdmin
} from '../database/bootstrapPlatform.js';

async function runBootstrap() {
  let connected = false;
  try {
    await connectDB();
    connected = true;
    const admin = await ensurePredefinedAdmin();
    const catalog = await ensureDefaultCatalog();
    console.log(
      `Bootstrap complete. Admin: ${admin ? admin.email : 'not configured'}; new categories: ${catalog.createdCategories}, new services: ${catalog.createdServices}.`
    );
  } catch (error) {
    console.error('Platform bootstrap failed:', error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  } finally {
    if (connected) await mongoose.disconnect();
  }
}

const isDirectExecution = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  await runBootstrap();
}
