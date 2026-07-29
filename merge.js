const fs = require('fs');
let base = fs.readFileSync('apps/api/prisma/schema.prisma', 'utf8');
let custom = fs.readFileSync('apps/api/prisma/schema.prisma.temp', 'utf8');

// Strip out the generator and datasource from custom
custom = custom.replace(/generator client \{[\s\S]*?\}/, '');
custom = custom.replace(/datasource db \{[\s\S]*?\}/, '');

// Add @@schema("public") to all models and enums in custom
custom = custom.replace(/model\s+(\w+)\s+\{([\s\S]*?)\}/g, (match, name, body) => {
  if (body.includes('@@schema')) return match;
  return `model ${name} {${body}\n  @@schema("public")\n}`;
});

custom = custom.replace(/enum\s+(\w+)\s+\{([\s\S]*?)\}/g, (match, name, body) => {
  if (body.includes('@@schema')) return match;
  return `enum ${name} {${body}\n  @@schema("public")\n}`;
});

// Append custom to base
fs.writeFileSync('apps/api/prisma/schema.prisma', base + '\n\n// --- CUSTOM SHRIDE MODELS ---\n' + custom);
console.log("Merged schema successfully!");
