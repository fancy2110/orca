#!/usr/bin/env node
// Mint a paste-code / deep-link PairingOffer for the mock server (item 53).
// Usage: node s0-3-evidence/mint-pairing-code.mjs <mock-server-secret-key-file> <endpoint> <deviceToken>
import { readFileSync } from 'node:fs'
import nacl from 'tweetnacl'

const keyFile = process.argv[2]
const endpoint = process.argv[3] ?? 'ws://127.0.0.1:6791'
const deviceToken = process.argv[4] ?? 'mock-device-token'

const secretKey = Buffer.from(readFileSync(keyFile, 'utf-8').trim(), 'base64')
const publicKeyB64 = Buffer.from(nacl.box.keyPair.fromSecretKey(secretKey).publicKey).toString(
  'base64'
)

const offer = {
  v: 2,
  endpoint,
  deviceToken,
  publicKeyB64,
  pairedDeviceId: 'mock-device-id'
}

const base64 = Buffer.from(JSON.stringify(offer), 'utf-8').toString('base64')
const base64url = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

console.log('offer:', JSON.stringify(offer, null, 2))
console.log(`deep-link: orca://pair?code=${base64url}`)
