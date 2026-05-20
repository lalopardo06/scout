require('dotenv').config();
const express = require('express');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/lead', require('./routes/lead'));
app.use('/vapi', require('./routes/vapi'));
app.use('/dashboard', require('./routes/dashboard'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'scout', timestamp: new Date().toISOString() }));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  console.error('[error]', err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Scout running on port ${PORT}`));
