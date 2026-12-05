import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const mainEnvPath = fileURLToPath(new URL('../../.env', import.meta.url));
dotenv.config({ path: mainEnvPath });
