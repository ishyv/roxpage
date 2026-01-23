<!--
  /links route page
  
  Dedicated page for the Links/Socials section.
-->
<script lang="ts">
  import SectionPageLayout from "$lib/features/shared/SectionPageLayout.svelte";
  import Links from "$lib/comp/rox-page/sections/Links.svelte";
</script>

<SectionPageLayout
  title="Links"
  sectionId="links-page"
  viewTransitionName="section-links"
  description="Find Rox on social media - Twitch, YouTube, Twitter, Discord and more."
>
  <Links />
</SectionPageLayout>
