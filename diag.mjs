import fs from 'fs';

const log = (msg) => {
  console.log(msg);
  fs.appendFileSync('diag.log', msg + '\n');
};

log('=== DIAGNOSTIC START ===');

// Test 1: dotenv
try {
  const { config } = await import('dotenv');
  config();
  log('✅ dotenv OK');
  log(`   GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? 'SET' : 'NOT SET'}`);
  log(`   SERVER_PORT: ${process.env.SERVER_PORT}`);
} catch (e) {
  log(`❌ dotenv FAILED: ${e.message}`);
}

// Test 2: express
try {
  await import('express');
  log('✅ express OK');
} catch (e) {
  log(`❌ express FAILED: ${e.message}`);
}

// Test 3: cors
try {
  await import('cors');
  log('✅ cors OK');
} catch (e) {
  log(`❌ cors FAILED: ${e.message}`);
}

// Test 4: ws
try {
  await import('ws');
  log('✅ ws OK');
} catch (e) {
  log(`❌ ws FAILED: ${e.message}`);
}

// Test 5: src/utils/gemini.js
try {
  await import('./src/utils/gemini.js');
  log('✅ src/utils/gemini.js OK');
} catch (e) {
  log(`❌ src/utils/gemini.js FAILED: ${e.message}`);
}

// Test 6: src/config/graph.js
try {
  await import('./src/config/graph.js');
  log('✅ src/config/graph.js OK');
} catch (e) {
  log(`❌ src/config/graph.js FAILED: ${e.message}`);
}

// Test 7: server/routes/projects.js
try {
  await import('./server/routes/projects.js');
  log('✅ server/routes/projects.js OK');
} catch (e) {
  log(`❌ server/routes/projects.js FAILED: ${e.message}`);
}

// Test 8: server/ws/handler.js
try {
  await import('./server/ws/handler.js');
  log('✅ server/ws/handler.js OK');
} catch (e) {
  log(`❌ server/ws/handler.js FAILED: ${e.message}`);
}

log('=== DIAGNOSTIC END ===');
