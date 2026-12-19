
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'database.json');

export async function DELETE() {
  if (fs.existsSync(DB_FILE)) {
    fs.unlinkSync(DB_FILE);
    return NextResponse.json({ success: true, message: 'Database reset. It will be re-seeded on next request.' });
  }
  return NextResponse.json({ success: false, message: 'Database file not found.' });
}
