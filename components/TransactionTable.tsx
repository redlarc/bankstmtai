import React from 'react';
import { Transaction } from '../types';

interface TransactionTableProps {
  transactions: Transaction[];
  onUpdate: (updatedTransactions: Transaction[]) => void;
}

const TransactionTable: React.FC<TransactionTableProps> = ({ transactions, onUpdate }) => {
  const handleEdit = (id: string, field: keyof Transaction, value: string | number) => {
    const updated = transactions.map((t) => {
      if (t.id === id) {
        return { ...t, [field]: value };
      }
      return t;
    });
    onUpdate(updated);
  };

  const handleDelete = (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    onUpdate(updated);
  };

  const totalDebits = transactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0);
  const totalCredits = transactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="w-full bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-[600px]">
      {/* Header Statistics */}
      <div className="p-4 bg-gray-50 border-b border-gray-200 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex gap-6">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Transactions</span>
            <p className="text-xl font-bold text-gray-800">{transactions.length}</p>
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total In</span>
            <p className="text-xl font-bold text-green-600">+{totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Out</span>
            <p className="text-xl font-bold text-red-600">{totalDebits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead className="bg-white sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">Date</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">Description</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200 text-right">Amount</th>
              <th className="p-4 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {transactions.map((transaction) => (
              <tr key={transaction.id} className="hover:bg-blue-50/50 transition-colors group">
                <td className="p-3">
                  <input
                    type="text"
                    value={transaction.date}
                    onChange={(e) => handleEdit(transaction.id, 'date', e.target.value)}
                    className="w-full bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-2 py-1 text-sm text-gray-700"
                  />
                </td>
                <td className="p-3">
                  <input
                    type="text"
                    value={transaction.description}
                    onChange={(e) => handleEdit(transaction.id, 'description', e.target.value)}
                    className="w-full bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-2 py-1 text-sm text-gray-900 font-medium"
                  />
                </td>
                <td className="p-3 text-right">
                  <input
                    type="number"
                    value={transaction.amount}
                    onChange={(e) => handleEdit(transaction.id, 'amount', parseFloat(e.target.value))}
                    className={`w-full text-right bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-2 py-1 text-sm font-mono ${
                      transaction.amount < 0 ? 'text-red-600' : 'text-green-600'
                    }`}
                  />
                </td>
                <td className="p-3 text-center">
                  <button
                    onClick={() => handleDelete(transaction.id)}
                    className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    title="Delete row"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionTable;
