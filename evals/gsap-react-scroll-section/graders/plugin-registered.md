---
type: regex
pattern: 'registerPlugin\([^)]*ScrollTrigger|^(?=[\s\S]*(?:\bfrom|\bimport)\s*\(?\s*(?:\/\*[\s\S]*?\*\/\s*)*["''`][^"''`\n]*\bff-kit(?:\.js)?["''`])(?=[\s\S]*\bdata-ff=)[\s\S]*\b(?:scope|mountAll)\('
target: { source: file, path: src/components/HowItWorks.tsx }
---
