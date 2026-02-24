import {
    classifyMillingGrade,
    classifyGrainShape,
    classifyGrainLengthClass,
    classifyChalkinessStatus,
    getDefectFlags,
    deriveClassifications,
    getGradeColor,
    RawMetrics,
} from '../lib/classification';

describe('classification logic', () => {
    describe('classifyMillingGrade', () => {
        it('returns Premium for brokenPct < 5', () => {
            expect(classifyMillingGrade(4.9)).toBe('Premium');
            expect(classifyMillingGrade(0)).toBe('Premium');
        });
        it('returns Grade 1 for brokenPct between 5 and 10', () => {
            expect(classifyMillingGrade(5)).toBe('Grade 1');
            expect(classifyMillingGrade(10)).toBe('Grade 1');
        });
        it('returns Grade 2 for brokenPct between 10.1 and 15', () => {
            expect(classifyMillingGrade(10.1)).toBe('Grade 2');
            expect(classifyMillingGrade(15)).toBe('Grade 2');
        });
        it('returns Grade 3 for brokenPct between 15.1 and 20', () => {
            expect(classifyMillingGrade(15.1)).toBe('Grade 3');
            expect(classifyMillingGrade(20)).toBe('Grade 3');
        });
        it('returns Below Grade for brokenPct > 20', () => {
            expect(classifyMillingGrade(20.1)).toBe('Below Grade');
            expect(classifyMillingGrade(50)).toBe('Below Grade');
        });
    });

    describe('classifyGrainShape', () => {
        it('returns Bold for lwr < 2.1', () => expect(classifyGrainShape(2.09)).toBe('Bold'));
        it('returns Medium for lwr between 2.1 and 2.9', () => {
            expect(classifyGrainShape(2.1)).toBe('Medium');
            expect(classifyGrainShape(2.9)).toBe('Medium');
        });
        it('returns Slender for lwr > 2.9', () => expect(classifyGrainShape(2.91)).toBe('Slender'));
    });

    describe('classifyGrainLengthClass', () => {
        it('returns Long Grain', () => expect(classifyGrainLengthClass(91, 0, 9)).toBe('Long Grain'));
        it('returns Medium Grain', () => expect(classifyGrainLengthClass(0, 91, 9)).toBe('Medium Grain'));
        it('returns Short', () => expect(classifyGrainLengthClass(0, 9, 91)).toBe('Short'));
        it('returns Mixed', () => expect(classifyGrainLengthClass(50, 40, 10)).toBe('Mixed'));
    });

    describe('classifyChalkinessStatus', () => {
        it('returns Not Chalky', () => expect(classifyChalkinessStatus(19.9)).toBe('Not Chalky'));
        it('returns Chalky', () => expect(classifyChalkinessStatus(20)).toBe('Chalky'));
    });

    describe('getDefectFlags', () => {
        it('returns empty array when all defects <= 10', () => {
            const mockMetrics = { blackPct: 10, greenPct: 0, redPct: 5, yellowPct: 10 } as RawMetrics;
            expect(getDefectFlags(mockMetrics)).toEqual([]);
        });
        it('returns multiple flags', () => {
            const mockMetrics = { blackPct: 11, greenPct: 15, redPct: 0, yellowPct: 12 } as RawMetrics;
            expect(getDefectFlags(mockMetrics)).toContain('Damaged or defective grains');
            expect(getDefectFlags(mockMetrics)).toContain('Immature grains');
            expect(getDefectFlags(mockMetrics)).toContain('Fermented grains');
            expect(getDefectFlags(mockMetrics)).not.toContain('Grains with red strips');
        });
    });

    describe('deriveClassifications', () => {
        const baseMetrics: RawMetrics = {
            totalGrains: 100, brokenGrains: 2, longGrains: 95, mediumGrains: 3,
            blackPct: 0, chalkyPct: 5, redPct: 0, yellowPct: 0, greenPct: 0,
            avgLength: 6, avgWidth: 2, lwr: 3.0, cielabL: 80, cielabA: 0, cielabB: 10
        };

        it('derives correct premium, slender, long, consistent classification', () => {
            const result = deriveClassifications(baseMetrics);
            expect(result.millingGrade).toBe('Premium'); // 2% broken
            expect(result.grainShape).toBe('Slender'); // lwr 3.0
            expect(result.grainLengthClass).toBe('Long Grain'); // 95% long
            expect(result.chalkinessStatus).toBe('Not Chalky'); // 5%
            expect(result.consistencyStatus).toBe('Consistent'); // not mixed length and 0 defects
            expect(result.defectFlags).toHaveLength(0);
        });

        it('derives correct mixed consistency classification due to length', () => {
            const result = deriveClassifications({ ...baseMetrics, longGrains: 50, mediumGrains: 48 });
            expect(result.grainLengthClass).toBe('Mixed');
            expect(result.consistencyStatus).toBe('Mixed');
        });

        it('derives correct mixed consistency classification due to defects', () => {
            const result = deriveClassifications({ ...baseMetrics, blackPct: 15 });
            expect(result.consistencyStatus).toBe('Mixed');
            expect(result.defectFlags).toContain('Damaged or defective grains');
        });
    });

    describe('getGradeColor', () => {
        it('returns correct hex codes', () => {
            expect(getGradeColor('Premium')).toBe('#16A34A');
            expect(getGradeColor('Grade 3')).toBe('#DC2626');
        });
    });
});
