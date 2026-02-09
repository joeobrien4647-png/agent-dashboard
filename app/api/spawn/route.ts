import { NextRequest, NextResponse } from 'next/server';
import { execSync } from 'child_process';

export async function POST(request: NextRequest) {
  try {
    const { agentId, task } = await request.json();
    
    if (!agentId || !task) {
      return NextResponse.json({ error: 'Missing agentId or task' }, { status: 400 });
    }
    
    // Spawn via clawdbot CLI
    // In production, you'd call the gateway API directly
    const command = `clawdbot spawn --agent ${agentId} --task "${task.replace(/"/g, '\\"')}" 2>&1`;
    
    try {
      const result = execSync(command, {
        encoding: 'utf-8',
        timeout: 10000,
      });
      
      return NextResponse.json({ success: true, output: result });
    } catch (execError: any) {
      // Even if command fails, return the output for debugging
      return NextResponse.json({ 
        success: false, 
        error: execError.message,
        output: execError.stdout || execError.stderr 
      });
    }
  } catch (error) {
    console.error('Error spawning task:', error);
    return NextResponse.json({ error: 'Failed to spawn task' }, { status: 500 });
  }
}
