import { useActivations } from '../hooks/useActivations';
import { UserCheck, UserX, Loader2, Calendar, Mail, User as UserIcon, ShieldAlert } from 'lucide-react';

export const Activations = () => {
  const { inactiveUsers, isLoading, isError, activateUser, isActivating } = useActivations();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-slate-900" />
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Loading activation requests...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-red-500">
        <ShieldAlert className="w-12 h-12" />
        <p className="font-bold uppercase tracking-widest text-xs">Error loading requests. Please ensure you have staff permissions.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic">Account Activations</h2>
          <p className="text-slate-500 text-sm font-medium">Manage pending registration requests from new users.</p>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-2xl px-6 py-3 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <UserIcon className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <span className="block text-xl font-black text-blue-900 leading-none">{inactiveUsers.length}</span>
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Pending Requests</span>
          </div>
        </div>
      </div>

      {inactiveUsers.length === 0 ? (
        <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <UserCheck className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2 tracking-tight">Everything is up to date!</h3>
          <p className="text-slate-500 font-medium max-w-xs mx-auto">There are no pending activation requests at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {inactiveUsers.map((user) => (
            <div key={user.id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center shrink-0 shadow-lg group-hover:scale-105 transition-transform">
                    <span className="text-xl font-black text-white uppercase">
                      {user.first_name?.[0] || user.username[0]}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-slate-900 leading-tight tracking-tight">
                      {user.first_name} {user.last_name}
                      <span className="ml-2 text-xs font-bold text-slate-400 font-mono">@{user.username}</span>
                    </h3>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                        <Mail className="w-3.5 h-3.5" />
                        {user.email}
                      </div>
                      <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                        <Calendar className="w-3.5 h-3.5" />
                        Joined {new Date(user.date_joined).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => activateUser(user.id)}
                    disabled={isActivating}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#00A19A] transition-colors disabled:opacity-50 shadow-lg shadow-slate-900/10"
                  >
                    {isActivating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UserCheck className="w-3.5 h-3.5" />
                    )}
                    Activate
                  </button>
                  <button
                    disabled={isActivating}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 hover:text-red-500 transition-colors disabled:opacity-50"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
