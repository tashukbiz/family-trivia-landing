import { copyFile, mkdir } from 'node:fs/promises';

// The existing export uses slashless routes. The campaign link also needs a
// directory index so a host that serves static files can resolve its final slash.
await mkdir('out/play-survey', { recursive: true });
await copyFile('out/play-survey.html', 'out/play-survey/index.html');
