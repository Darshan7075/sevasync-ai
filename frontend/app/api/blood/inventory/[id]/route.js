import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../../db';

export async function PATCH(request, { params }) {
  const { id } = params;
  const updates = await request.json();
  const db = getDB();
  
  db.bloodInventory = db.bloodInventory.map(item => 
    item.id === parseInt(id) ? { ...item, ...updates } : item
  );
  
  saveDB(db);
  return NextResponse.json({ success: true });
}
