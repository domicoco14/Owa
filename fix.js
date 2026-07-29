const fs = require('fs');
let text = fs.readFileSync('apps/api/prisma/schema.prisma', 'utf8');

text = text.replace(/model\s+(\w+)\s+\{([\s\S]*?)\}/g, (match, name, body) => {
  if (body.includes('@@schema')) return match;
  return `model ${name} {${body}\n  @@schema("public")\n}`;
});

text = text.replace(/enum\s+(\w+)\s+\{([\s\S]*?)\}/g, (match, name, body) => {
  if (body.includes('@@schema')) return match;
  return `enum ${name} {${body}\n  @@schema("public")\n}`;
});

fs.writeFileSync('apps/api/prisma/schema.prisma', text);
console.log('Fixed schema');
