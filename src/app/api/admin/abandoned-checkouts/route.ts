import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { connectToDatabase } from "@/lib/mongodb";
import { AbandonedCheckout } from "@/models/AbandonedCheckout";

export async function GET() {
  if (!(await getAdminSession())) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  try {
    await connectToDatabase();
    const checkouts = await AbandonedCheckout.find({}).sort({ lastUpdatedAt: -1 }).limit(500).lean();
    return NextResponse.json({ success: true, checkouts });
  } catch (error) {
    console.error("Unable to load abandoned checkouts", error);
    return NextResponse.json({ success: false, message: "Unable to load abandoned checkouts" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await getAdminSession())) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await request.json();
    if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ success: false }, { status: 400 });
    await connectToDatabase();
    await AbandonedCheckout.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
