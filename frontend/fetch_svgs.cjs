const https = require('https');
const fs = require('fs');

https.get('https://acmnitsurat.in/', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    const svgs = data.match(/<svg.*?<\/svg>/g);
    if (svgs) {
      console.log(`Found ${svgs.length} SVGs:`);
      svgs.forEach((svg, index) => {
        if (svg.includes('stroke') || svg.includes('fill="none"')) {
           console.log(`\n--- Match ${index} ---`);
           console.log(svg);
        }
      });
      console.log("\nAll paths:");
      const paths = data.match(/<path.*?d=".*?".*?>/g);
      if (paths) {
        paths.forEach(p => console.log(p));
      }
    } else {
      console.log('No SVGs found.');
    }
  });
}).on("error", (err) => {
  console.log("Error: " + err.message);
});
