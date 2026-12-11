import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isDeniedFinalHost,
  matchDeniedFinalUrlPattern,
  validateOfficialUrl,
} from '../lib/url_policy.mjs';

import { classifyFinalUrl } from '../lib/url_suspicion.mjs';

test('url_policy: dot-tech and dot-attorney are denied final hosts', () => {
  assert.equal(isDeniedFinalHost('dot-tech.org'), true);
  assert.equal(isDeniedFinalHost('www.dot-tech.org'), true);
  assert.equal(isDeniedFinalHost('dot-attorney.org'), true);
  assert.equal(isDeniedFinalHost('www.dot-attorney.org'), true);
});

test('url_policy: manually verified adult platforms are denied', () => {
  for (const url of ['https://deepfake.com/', 'https://deepnude.com/']) {
    const result = validateOfficialUrl(url, {
      slug: 'deepfake',
      title: 'Deepfake',
    });
    assert.equal(result.ok, false, `${url} must not be accepted as an official tool URL`);
  }
});

test('url_policy: denied final URL patterns are detected', () => {
  assert.equal(matchDeniedFinalUrlPattern('https://example.com/domain-for-sale'), 'final_url_matches_denied_pattern');
  assert.equal(matchDeniedFinalUrlPattern('https://dan.com/buy-domain/example.com'), 'final_url_matches_denied_pattern');
  assert.equal(matchDeniedFinalUrlPattern('https://sedo.com/search/details/example-com'), 'final_url_matches_denied_pattern');
});

test('url_policy: legitimate google product subdomains are allowed', () => {
  const r = validateOfficialUrl('https://workspace.google.com/', {
    slug: 'google-workspace',
    title: 'Google Workspace',
  });
  assert.equal(r.ok, true);
});

test('url_policy: product domains containing city are allowed', () => {
  const r = validateOfficialUrl('https://www.udacity.com/', {
    slug: 'udacity',
    title: 'Udacity',
  });
  assert.equal(r.ok, true);
});

test('url_policy: hostname mismatch is advisory and does not block a valid URL', () => {
  const r = validateOfficialUrl('https://snorkel.ai/', {
    slug: 'unrelated-product',
    title: 'Unrelated Product',
  });
  assert.equal(r.ok, true);
  assert.ok(r.flags.includes('hostname_mismatch'));
});

test('url_suspicion: domain-for-sale URL is deny', () => {
  const r = classifyFinalUrl({ finalUrl: 'https://example.com/domain-for-sale' });
  assert.equal(r.verdict, 'deny');
  assert.ok(r.reasons.includes('final_url_matches_denied_pattern'));
  assert.ok(r.reasons.includes('redirected_to_parking_or_domain_sale'));
});

test('url_suspicion: parking provider is deny', () => {
  const r = classifyFinalUrl({ finalUrl: 'https://dan.com/buy-domain/xxx' });
  assert.equal(r.verdict, 'deny');
  assert.ok(r.reasons.includes('final_host_parking_provider'));
  assert.ok(r.reasons.includes('redirected_to_parking_or_domain_sale'));
});

test('url_suspicion: content-hub style URL is review', () => {
  const r = classifyFinalUrl({ finalUrl: 'https://somehub.com/blog/tool-x' });
  assert.equal(r.verdict, 'review');
  assert.ok(r.reasons.includes('final_url_suspicious_content_hub'));
});

test('url_suspicion: normal product URL is allow', () => {
  const r = classifyFinalUrl({ finalUrl: 'https://snorkel.ai/' });
  assert.equal(r.verdict, 'allow');
  assert.equal(r.reasons.length, 0);
});
