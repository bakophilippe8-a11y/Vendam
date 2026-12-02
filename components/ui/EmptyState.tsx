export default function EmptyState({ message }: { message: string }) {
  return (
    <div className="card bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
      {message}
    </div>
  );
}
