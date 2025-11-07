import { useState, useCallback } from 'react';

interface CsvParseResult<T> {
  data: T[];
  errors: string[];
}

interface CsvParserOptions<T> {
  headers?: (keyof T)[];
  delimiter?: string;
}

const useCsvParser = <T extends Record<string, any>>() => {
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parse = useCallback(
    (csvText: string, options: CsvParserOptions<T> = {}): CsvParseResult<T> => {
      setIsParsing(true);
      setError(null);

      const { delimiter = ',' } = options;
      const result: CsvParseResult<T> = { data: [], errors: [] };

      try {
        const lines = csvText.trim().split(/\r?\n/);
        if (lines.length === 0) {
          result.errors.push('CSV file is empty.');
          return result;
        }

        const headerRow = lines[0].split(delimiter).map(h => h.trim());
        const headers = options.headers || (headerRow as (keyof T)[]);

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i];
          if (!line.trim()) continue; // Skip empty lines

          const values = line.split(delimiter).map(v => v.trim());
          if (values.length !== headers.length) {
            result.errors.push(`Row ${i + 1}: Mismatched number of columns. Expected ${headers.length}, got ${values.length}.`);
            continue;
          }

          const entry = headers.reduce((obj, header, index) => {
            obj[header] = values[index] as any;
            return obj;
          }, {} as T);

          result.data.push(entry);
        }
      } catch (e: any) {
        setError(e.message || 'An unexpected error occurred during parsing.');
        result.errors.push('A critical error stopped the parsing process.');
      } finally {
        setIsParsing(false);
      }
      
      return result;
    },
    []
  );

  return { parse, isParsing, error };
};

export default useCsvParser;
