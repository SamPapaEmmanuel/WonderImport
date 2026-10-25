import { describe, expect, it } from 'vitest';
import { apiRouting } from './api-routing';

describe('API routing on network devices', () => {
  it.each([
    ['http://localhost:4000/api', 'http://localhost:4000/api'],
    ['http://127.0.0.1:4000/api/', 'http://127.0.0.1:4000/api'],
    ['http://[::1]:4000/api', 'http://[::1]:4000/api'],
    ['http://localhost:4000', 'http://localhost:4000'],
  ])('proxies the local development API %s through the open frontend origin', (configured, target) => {
    expect(apiRouting(configured, true)).toEqual({ browserBaseUrl: '/api', proxyTarget: target });
  });

  it.each([
    ['https://wonderimport-api.example/api', true],
    ['http://192.168.1.20:4000/api', true],
    ['http://localhost:4000/api', false],
    ['/api', true],
  ])('preserves explicitly configured external or production URLs: %s', (configured, development) => {
    expect(apiRouting(configured as string, development as boolean)).toEqual({ browserBaseUrl: configured, proxyTarget: null });
  });
});
