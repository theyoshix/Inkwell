import { describe, expect, it } from 'vitest'
import { gpuName } from './systemInfo'

describe('gpuName', () => {
  it('unwraps ANGLE renderer strings', () => {
    expect(gpuName('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x00002786) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('NVIDIA GeForce RTX 4070')
    expect(gpuName('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('Intel(R) UHD Graphics 620')
  })

  it('keeps plain names and drops software renderers', () => {
    expect(gpuName('AMD Radeon RX 7800 XT')).toBe('AMD Radeon RX 7800 XT')
    expect(gpuName('ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe('')
    expect(gpuName('Google SwiftShader')).toBe('')
    expect(gpuName('')).toBe('')
  })
})
