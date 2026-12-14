import { describe, expect, it } from 'vitest';
import { formatDate } from './blog';

describe('formatDate', () => {
	it('keeps the calendar date west of UTC', () => {
		const tz = process.env.TZ;
		process.env.TZ = 'America/Los_Angeles';
		try {
			expect(formatDate('2026-11-04')).toBe('November 4, 2026');
		} finally {
			process.env.TZ = tz;
		}
	});
});
