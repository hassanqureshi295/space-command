export default function PagePlaceholder({ title, description }) {
    return (
      <div className="space-y-5">
  
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {title}
          </h1>
  
          <p className="text-sm text-slate-500 mt-1">
            {description}
          </p>
        </div>
  
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
  
          <h2 className="text-base font-semibold text-slate-800">
            {title}
          </h2>
  
          <p className="text-sm text-slate-500 mt-2">
            This module is currently under development.
          </p>
  
        </div>
  
      </div>
    );
  }