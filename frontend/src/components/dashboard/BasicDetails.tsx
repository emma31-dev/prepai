interface DetailItem {
  label: string;
  value: string;
  subValue?: string;
}

interface BasicDetailsProps {
  details?: DetailItem[];
}

const defaultDetails: DetailItem[] = [
  { label: "Gender", value: "Not set" },
  { label: "Age", value: "Not set" },
  { label: "Account Type", value: "Standard" },
  { label: "Joined", value: "Recently" },
];

const BasicDetails = ({ details = defaultDetails }: BasicDetailsProps) => {
  return (
    <div className="rounded-2xl p-6 shadow-sm h-full flex flex-col" style={{ backgroundColor: '#ffffff' }}>
      <h2 className="text-lg font-semibold mb-4" style={{ color: '#171717' }}>
        Basic Details
      </h2>
      
      <div className="flex-1 flex flex-col justify-center space-y-4">
        {details.map((detail, index) => (
          <div key={index} className="space-y-1">
            <p className="text-xs" style={{ color: '#737373' }}>{detail.label}</p>
            <p className="font-semibold text-base" style={{ color: '#171717' }}>{detail.value}</p>
            {detail.subValue && (
              <p className="text-sm" style={{ color: '#171717' }}>{detail.subValue}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BasicDetails;