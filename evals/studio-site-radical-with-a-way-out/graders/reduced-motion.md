---
type: regex
pattern: 'prefers-reduced-motion|^(?=[\s\S]*(?<!<!--[^>]*)<link\b[^>]*\bff-kit\.css\b)(?=[\s\S]*(?:<script\b[^>]*\bff-kit(?:\.bundle)?\.js\b|\bimport\b[^;<>]*["''][^"''<>]*\bff-kit\.js\b))'
target: { source: file, path: index.html }
---
