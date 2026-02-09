import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

export async function GET() {
  try {
    const registryPath = join(process.env.HOME || '', 'clawd/agents/registry.json');
    const data = readFileSync(registryPath, 'utf-8');
    const registry = JSON.parse(data);
    
    return NextResponse.json(registry);
  } catch (error) {
    console.error('Error reading agent registry:', error);
    return NextResponse.json({ agents: [] }, { status: 500 });
  }
}
