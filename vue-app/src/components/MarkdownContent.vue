<script lang="ts">
import { computed, defineComponent, h, type VNodeChild } from "vue";
import VarletImage from "./VarletImage.vue";
import { pictrsThumbnail, renderMarkdown } from "../services/markdown";
import { effectiveUserPreferences } from "../services/session";
import { adultConsentRequired } from "../services/consent";

export default defineComponent({
  name: "MarkdownContent",
  props: {
    source: { type: String, required: true },
    sensitive: { type: Boolean, default: false },
  },
  setup(props) {
    const content = computed(() => {
      const template = document.createElement("template");
      template.innerHTML = renderMarkdown(props.source);
      return Array.from(template.content.childNodes, renderNode);
    });

    function renderNode(node: Node): VNodeChild {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
      if (!(node instanceof Element)) return null;

      const tag = node.tagName.toLowerCase();
      if (
        (adultConsentRequired.value ||
          !effectiveUserPreferences.value.show_media) &&
        ["img", "video", "audio", "iframe"].includes(tag)
      ) {
        return null;
      }
      if (tag === "img") {
        const source = node.getAttribute("src") ?? "";
        if (!source) return null;

        return h(VarletImage, {
          src: pictrsThumbnail(source),
          previewSrc: source,
          alt: node.getAttribute("alt") ?? "",
          title: node.getAttribute("title") ?? undefined,
          width: node.getAttribute("width") ?? undefined,
          height: node.getAttribute("height") ?? undefined,
          loading: node.getAttribute("loading") ?? "lazy",
          className: node.getAttribute("class") ?? undefined,
          sensitive: props.sensitive,
          key: source,
        });
      }

      const attributes: Record<string, string> = {};
      for (const attribute of Array.from(node.attributes)) {
        attributes[attribute.name] = attribute.value;
      }
      if (tag === "a") {
        attributes.target = effectiveUserPreferences.value.open_links_in_new_tab
          ? "_blank"
          : "_self";
        if (attributes.target === "_blank") {
          attributes.rel = [attributes.rel, "noopener", "noreferrer"]
            .filter(Boolean)
            .join(" ");
        }
      }

      return h(tag, attributes, Array.from(node.childNodes, renderNode));
    }

    return () => h("div", { class: "markdown-content" }, content.value);
  },
});
</script>

<style scoped>
.markdown-content {
  min-width: 0;
}
</style>
