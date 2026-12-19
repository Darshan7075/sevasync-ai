import { NextResponse } from 'next/server';
import { getDB } from '../../db';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const db = getDB();
    
    // Simple demo auth
    if (email === 'admin@sevasync.ai' && password === 'admin123') {
      const user = { 
        id: "u-1", 
        name: "Devanshi Shah", 
        email: "admin@sevasync.ai", 
        role: "NGO Admin", 
        ngo: "SevaSync Global",
        avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Devanshi"
      };
      
      // In a real app we'd set a cookie/JWT here
      return NextResponse.json({ success: true, user });
    }
    
    return NextResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 });
  } catch (err) {
    return NextResponse.json({ success: false, message: "Internal Server Error" }, { status: 500 });
  }
}
