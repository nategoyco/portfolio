// The handler lives in lib/api/scores.js (unchanged from the old /api function).
import handler from '../../lib/api/scores';

export const config = { api: { bodyParser: { sizeLimit: '6mb' }, responseLimit: false } };
export default handler;
