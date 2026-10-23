#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import dotenv from 'dotenv';

dotenv.config();

const cmd = process.argv[2] || 'status';
const containerName = process.env.OMEGA_CONTAINER_NAME || 'omega';
const imageName = process.env.OMEGA_IMAGE || 'singularitynet/omega:v0.1.20';
const memoryVolume = process.env.OMEGA_MEMORY_VOLUME || 'omega-memory';
const port = process.env.PORT || '3005';
const provider = process.env.OMEGA_PROVIDER || 'OpenAIAPI';
const openaiapiUrl = process.env.OMEGA_OPENAIAPI_URL || 'https://api.groq.com/openai/v1/';
const model = process.env.OMEGA_MODEL || 'llama-3.3-70b-versatile';
const apiKey = process.env.OPENAIAPI_API_KEY || '';

if (cmd === 'start') {
  try {
    execFileSync('docker', ['rm', '-f', containerName], { stdio: 'ignore' });
  } catch {
    // ignore
  }
  const args = [
    'run',
    '-d',
    '-it',
    '--name',
    containerName,
    '--security-opt',
    'no-new-privileges:true',
    '--init',
    '--add-host=host.docker.internal:host-gateway',
    '--tmpfs',
    '/tmp:size=512m,mode=1777',
    '--tmpfs',
    '/var/tmp:size=128m,mode=1777',
    '--tmpfs',
    '/run:size=16m,mode=755',
    '--volume',
    `${memoryVolume}:/PeTTa/repos/Omega/memory`,
    '-e',
    `OPENAIAPI_API_KEY=${apiKey}`,
    '-e',
    'OMEGA_AUTH_SECRET=0000',
    '-e',
    'IMPORT_KB_ON_START=0',
    imageName,
    'commchannel=websocket',
    `WS_URL=ws://host.docker.internal:${port}/api/omega/ws`,
    `provider=${provider}`,
    'embeddingprovider=Local',
    `model=${model}`,
    `openaiapi_url=${openaiapiUrl}`,
    'securityPolicyPath=/PeTTa/repos/Omega/profile/policy.yaml',
  ];
  const out = execFileSync('docker', args, { encoding: 'utf-8' });
  console.log(`Started Omega container (${containerName}): ${out.trim()}`);
} else if (cmd === 'stop') {
  execFileSync('docker', ['stop', containerName], { stdio: 'inherit' });
} else {
  try {
    const out = execFileSync(
      'docker',
      ['inspect', '-f', 'Name={{.Name}} Running={{.State.Running}} Image={{.Config.Image}}', containerName],
      { encoding: 'utf-8' }
    );
    console.log(out.trim());
  } catch {
    console.log(`Container '${containerName}' is not running.`);
  }
}
