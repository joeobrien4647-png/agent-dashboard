import { NextResponse } from 'next/server';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface RoleCard {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  domain: string;
  inputs: string[];
  outputs: string[];
  boundaries: string[];
  escalation: string[];
}

function parseRoleCards(): RoleCard[] {
  const rolePath = join(process.env.HOME || '', 'clawd/agents/ROLE_CARDS.md');
  
  if (!existsSync(rolePath)) {
    return [];
  }

  const content = readFileSync(rolePath, 'utf-8');
  const roles: RoleCard[] = [];
  
  // Split by agent sections (## emoji Name)
  const sections = content.split(/\n## /);
  
  for (const section of sections) {
    if (!section.trim() || section.startsWith('#')) continue;
    
    // Parse header: "👔 COO (Chief Operating Officer)"
    const headerMatch = section.match(/^(.+?) (.+?)(?: \((.+?)\))?[\n\r]/);
    if (!headerMatch) continue;
    
    const emoji = headerMatch[1];
    const name = headerMatch[2];
    
    // Parse tagline
    const taglineMatch = section.match(/\*\*Tagline:\*\* (.+)/);
    const tagline = taglineMatch ? taglineMatch[1] : '';
    
    // Parse table rows
    const domainMatch = section.match(/\| \*\*Domain\*\* \| (.+?) \|/);
    const inputsMatch = section.match(/\| \*\*Inputs\*\* \| (.+?) \|/);
    const outputsMatch = section.match(/\| \*\*Outputs\*\* \| (.+?) \|/);
    const boundariesMatch = section.match(/\| \*\*Boundaries\*\* \| (.+?) \|/);
    const escalationMatch = section.match(/\| \*\*Escalation\*\* \| (.+?) \|/);
    
    const parseList = (str: string | undefined): string[] => {
      if (!str) return [];
      return str.split(/[,;]/).map(s => s.replace(/❌/g, '').trim()).filter(Boolean);
    };
    
    roles.push({
      id: name.toLowerCase().replace(/[^a-z]/g, ''),
      name,
      emoji,
      tagline,
      domain: domainMatch ? domainMatch[1] : '',
      inputs: parseList(inputsMatch?.[1]),
      outputs: parseList(outputsMatch?.[1]),
      boundaries: parseList(boundariesMatch?.[1]),
      escalation: parseList(escalationMatch?.[1]),
    });
  }
  
  return roles;
}

export async function GET() {
  const roles = parseRoleCards();
  return NextResponse.json({ roles });
}
