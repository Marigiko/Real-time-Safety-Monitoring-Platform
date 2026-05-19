#!/bin/bash
# Create clean package.json for Docker

for dir in apps/*; do
  if [ -f "$dir/package.json" ]; then
    # Remove workspace refs from dependencies
    node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('$dir/package.json'));
if (pkg.dependencies) {
  delete pkg.dependencies['@rtsp/domain'];
  delete pkg.dependencies['@rtsp/application'];
  delete pkg.dependencies['@rtsp/infrastructure'];
  delete pkg.dependencies['@rtsp/shared'];
}
fs.writeFileSync('$dir/package.json.docker', JSON.stringify(pkg, null, 2));
"
    mv "$dir/package.json.docker" "$dir/package.json"
  fi
done