import { NextResponse } from 'next/server';
import { execSync } from 'child_process';

export async function GET() {
  try {
    // Try to get sessions from clawdbot CLI
    // This is a simplified version - in production you'd use the gateway API directly
    const result = execSync('clawdbot sessions list --json 2>/dev/null || echo "[]"', {
      encoding: 'utf-8',
      timeout: 5000,
    });
    
    let sessions = [];
    try {
      sessions = JSON.parse(result);
    } catch {
      sessions = [];
    }
    
    return NextResponse.json({ sessions });
  } catch (error) {
    console.error('Error fetching sessions:', error);
    return NextResponse.json({ sessions: [] });
  }
}
