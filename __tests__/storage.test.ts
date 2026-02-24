import { userProfileSchema, scanResultSchema } from '../lib/storage';

describe('Storage Zod Validation', () => {
    describe('userProfileSchema', () => {
        it('validates a correct profile', () => {
            const validProfile = {
                fullName: 'Jane Doe',
                role: 'Farmer',
                organisation: 'Test Org',
                createdAt: new Date().toISOString(),
            };

            const result = userProfileSchema.safeParse(validProfile);
            expect(result.success).toBe(true);
        });

        it('rejects an invalid role enum', () => {
            const invalidProfile = {
                fullName: 'Jane Doe',
                role: 'Hacker', // invalid role
                organisation: 'Test Org',
                createdAt: new Date().toISOString(),
            };

            const result = userProfileSchema.safeParse(invalidProfile);
            expect(result.success).toBe(false);
        });

        it('rejects missing required fields', () => {
            const missingFields = {
                fullName: 'Jane Doe',
            };

            const result = userProfileSchema.safeParse(missingFields);
            expect(result.success).toBe(false);
        });
    });

    describe('scanResultSchema', () => {
        it('validates a complete scan result with optional geolocation', () => {
            const validScan = {
                id: '1234',
                imageUri: 'file://images/1',
                timestamp: new Date().toISOString(),
                latitude: 12.34,
                // no longitude is OK since it's optional
                rawMetrics: {
                    totalGrains: 100, brokenGrains: 5, longGrains: 90, mediumGrains: 5,
                    blackPct: 0, chalkyPct: 1, redPct: 0, yellowPct: 0, greenPct: 0,
                    avgLength: 6.5, avgWidth: 2.1, lwr: 3.1, cielabL: 75, cielabA: 0, cielabB: 12
                },
                derived: {
                    millingGrade: 'Grade 1',
                    grainShape: 'Slender',
                    grainLengthClass: 'Long Grain',
                    chalkinessStatus: 'Not Chalky',
                    consistencyStatus: 'Consistent',
                    defectFlags: []
                },
                modelVersion: 'v1.0'
            };

            const result = scanResultSchema.safeParse(validScan);
            expect(result.success).toBe(true);
        });

        it('rejects scan result with missing nested required metrics', () => {
            const invalidScan = {
                id: '1234',
                imageUri: 'file://images/1',
                timestamp: new Date().toISOString(),
                rawMetrics: {
                    // completely missing all metrics
                },
                derived: {
                    millingGrade: 'Grade 1',
                    grainShape: 'Slender',
                    grainLengthClass: 'Long Grain',
                    chalkinessStatus: 'Not Chalky',
                    consistencyStatus: 'Consistent',
                    defectFlags: []
                },
                modelVersion: 'v1.0'
            };

            const result = scanResultSchema.safeParse(invalidScan);
            expect(result.success).toBe(false);
        });
    });
});
