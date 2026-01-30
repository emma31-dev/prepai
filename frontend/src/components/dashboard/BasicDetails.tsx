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
    <div className="rounded-2xl p-6 shadow-sm" style={{ backgroundColor: '#ffffff' }}>
      <h2 className="text-2xl font-semibold mb-6" style={{ color: '#171717' }}>
        Basic Details
      </h2>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {details.map((detail, index) => (
          <div key={index} className="space-y-1">
            <p className="text-sm" style={{ color: '#737373' }}>{detail.label}</p>
            <p className="font-semibold text-lg" style={{ color: '#171717' }}>{detail.value}</p>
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