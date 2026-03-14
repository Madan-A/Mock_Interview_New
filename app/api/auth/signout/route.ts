// export const dynamic = "force-dynamic";
// import { cookies } from "next/headers";
// import { NextResponse } from "next/server";

// export async function POST() {
//   try {
//     const cookieStore = await cookies();
//     cookieStore.delete("session");

//     return NextResponse.json({ success: true });
//   } catch (error) {
//     console.error("Error signing out:", error);
//     return NextResponse.json({ error: "Failed to sign out" }, { status: 500 });
//   }
// }

export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const cookieStore = cookies();

    // Delete the session cookie
    (await
      // Delete the session cookie
      cookieStore).delete("session");

    return NextResponse.json({ success: true, message: "Signed out successfully" });
  } catch (error) {
    console.error("Error signing out:", error);

    return NextResponse.json(
      { success: false, error: "Failed to sign out" },
      { status: 500 }
    );
  }
}
