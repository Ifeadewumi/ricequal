import { escapeCsvField } from '../lib/export';

jest.mock('expo-file-system');
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));

describe('CSV Export Logic', () => {
    describe('escapeCsvField', () => {
        it('returns numbers as strings without quotes', () => {
            expect(escapeCsvField(42)).toBe('42');
            expect(escapeCsvField(0)).toBe('0');
            expect(escapeCsvField(3.14)).toBe('3.14');
        });

        it('returns simple strings without quotes', () => {
            expect(escapeCsvField('hello')).toBe('hello');
            expect(escapeCsvField('Grade 1')).toBe('Grade 1');
            expect(escapeCsvField('')).toBe('');
        });

        it('wraps strings containing commas in double quotes', () => {
            expect(escapeCsvField('hello, world')).toBe('"hello, world"');
            expect(escapeCsvField('Grade 1, Premium')).toBe('"Grade 1, Premium"');
            expect(escapeCsvField(',')).toBe('","');
        });

        it('wraps strings containing newlines in double quotes', () => {
            expect(escapeCsvField('hello\nworld')).toBe('"hello\nworld"');
            expect(escapeCsvField('hello\r\nworld')).toBe('"hello\r\nworld"');
            expect(escapeCsvField('\n')).toBe('"\n"');
        });

        it('wraps strings containing double quotes and escapes internal quotes', () => {
            expect(escapeCsvField('He said "hello"')).toBe('"He said ""hello"""');
            expect(escapeCsvField('""')).toBe('""""""'); // two quotes becomes enclosed four quotes
            expect(escapeCsvField('"')).toBe('""""'); // one quote becomes enclosed two quotes
        });

        it('handles mixed special characters correctly', () => {
            expect(escapeCsvField('Item, description: "excellent"\nPrice')).toBe('"Item, description: ""excellent""\nPrice"');
        });
    });
});
