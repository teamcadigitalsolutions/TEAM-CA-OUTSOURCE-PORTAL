import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#0b78d0] to-[#004d8a] p-4">
      <div className="mb-6 text-center text-white">
        <h1 className="text-2xl font-bold">TeamCA DIGITAL SOLUTIONS</h1>
        <p className="text-sm text-blue-100">
          Create your TeamCA Client Portal account
        </p>
      </div>
      <SignUp
        appearance={{
          elements: {
            card: "shadow-2xl rounded-2xl",
          },
        }}
      />
    </div>
  );
}
