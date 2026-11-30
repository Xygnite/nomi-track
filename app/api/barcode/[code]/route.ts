import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session';
import { isBarcode, lookupBarcode } from '@/lib/off';

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!(await currentUser())) return NextResponse.json({ error: 'Please log in again' }, { status: 401 });
  const { code } = await params;
  if (!isBarcode(code)) return NextResponse.json({ error: 'A barcode is 8 to 14 digits' }, { status: 400 });
  try {
    const product = await lookupBarcode(code);
    return product ? NextResponse.json(product) : NextResponse.json({ error: 'Not found' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Couldn't reach the product database. Try again." }, { status: 502 });
  }
}
