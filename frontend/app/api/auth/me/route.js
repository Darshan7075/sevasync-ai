import { NextResponse } from 'next/server';

export async function GET() {
  // In a real app, this would check a JWT/Session cookie
  return NextResponse.json({ success: true, user: null });
}
