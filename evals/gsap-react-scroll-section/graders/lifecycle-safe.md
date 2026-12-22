---
type: regex
pattern: 'useGSAP|gsap\.context\(|^(?=[\s\S]*(?:\bfrom|\bimport)\s*\(?\s*(?:\/\*[\s\S]*?\*\/\s*)*["''`][^"''`\n]*\bff-kit(?:\.js)?["''`])(?=[\s\S]*\b(?:scope|mountAll)\()[\s\S]*(?:(?:Effect\(\s*\(\)\s*=>|\breturn)\s*(?:[\w$.!]+\s*(?:\?|&&)\s*)?scope\(|\b([\w$]+)\s*=\s*scope\([\s\S]*?\breturn\s+\1\b|\breturn\s*(?:\(\)\s*=>|function\s*\w*\(\))[^}]*\w!?(?:\?\.)?\()'
target: { source: file, path: src/components/HowItWorks.tsx }
---
