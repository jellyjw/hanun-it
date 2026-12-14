import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SelectGroup } from '@radix-ui/react-select';

export default function SelectBox({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label="정렬"
        className="h-12 w-[140px] rounded-xl border-transparent bg-gray-100 px-4 text-[15px] font-semibold text-gray-800 transition-colors duration-200 hover:bg-gray-200 focus:ring-brand-500"
      >
        <SelectValue placeholder="Theme" />
      </SelectTrigger>
      <SelectContent className="rounded-2xl border-gray-200 bg-white p-1 shadow-[0_12px_32px_rgba(2,32,71,0.10),0_2px_6px_rgba(2,32,71,0.06)]">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="h-10 cursor-pointer rounded-xl text-[15px] transition-colors duration-150 hover:bg-gray-100 focus:bg-gray-100"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
