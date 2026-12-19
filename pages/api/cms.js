// The handler lives in lib/api/cms.js (unchanged from the old /api function).
import handler from '../../lib/api/cms';

export const config = { api: { bodyParser: { sizeLimit: '6mb' }, responseLimit: false } };
export default handler;
