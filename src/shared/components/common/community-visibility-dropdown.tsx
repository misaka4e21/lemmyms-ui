import { CommunityVisibility } from "lemmy-js-client";
import { COMMUNITY_VISIBILITY_OPTIONS } from "@utils/community-visibility";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";

const options: FilterOption<CommunityVisibility>[] =
  COMMUNITY_VISIBILITY_OPTIONS;

type CommunityVisibilityDropdownProps = {
  currentOption: CommunityVisibility;
  onSelect: (val: CommunityVisibility) => void;
  className?: string;
};
export function CommunityVisibilityDropdown({
  currentOption,
  onSelect,
  className,
}: CommunityVisibilityDropdownProps) {
  return (
    <FilterChipDropdown
      allOptions={options}
      currentOption={options.find(t => t.value === currentOption)}
      onSelect={onSelect}
      className={className}
    />
  );
}
