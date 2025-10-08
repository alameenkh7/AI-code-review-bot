const jwt = require('jsonwebtoken');
const axios = require('axios');
require('dotenv').config();

const appId = process.env.GITHUB_APP_ID;
const privateKey = process.env.GITHUB_PRIVATE_KEY;

// Generate JWT
const payload = {
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 600,
  iss: appId,
};

const token = jwt.sign(payload, privateKey, { algorithm: 'RS256' });

// Check installations
axios
  .get('https://api.github.com/app/installations', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  })
  .then((response) => {
    console.log('GitHub App Installations:');
    console.log(JSON.stringify(response.data, null, 2));
  })
  .catch((error) => {
    console.error('Error:', error.response?.data || error.message);
  });
