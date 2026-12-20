import { CommunityVisibility } from "lemmy-js-client";
import { COMMUNITY_VISIBILITY_OPTIONS } from "@utils/community-visibility";
import { FilterChipDropdown, FilterOption } from "./filter-chip-dropdown";
import { Icon } from "./icon";
import { communityVisibilityHelpUrl, relTags } from "@utils/config";
import { I18NextService } from "@services/I18NextService";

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
    <div className="d-flex align-items-center">
      <FilterChipDropdown
        allOptions={options}
        currentOption={options.find(t => t.value === currentOption)}
        onSelect={onSelect}
        className={className}
      >
        <VisibilityHelp />
      </FilterChipDropdown>
    </div>
  );
}

function VisibilityHelp() {
  return (
    <a
      className="dropdown-item text-xs d-flex align-items-center justify-content-between gap-2"
      href={communityVisibilityHelpUrl}
      rel={relTags}
    >
      <span>{I18NextService.i18n.t("community_visibility_help")}</span>
      <Icon icon="help-circle" classes="icon-inline flex-shrink-0" />
    </a>
  );
}
