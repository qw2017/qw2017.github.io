---
layout: lab
title: X-Resilience Lab
permalink: /x-resilience-lab/
lead: "Founded and directed by Qiong Wang."
---

## What we do

[Describe the lab's mission and approach in a paragraph or two.]

## Current work

<ul>
  {%- assign lab_projects = site.projects | sort: "order" -%}
  {%- for project in lab_projects %}
  <li><a href="{{ project.url | relative_url }}">{{ project.title | escape }}</a></li>
  {%- endfor %}
</ul>

## People

{% include people.html %}

## Get involved

Students, community partners and collaborators are welcome to get in touch at
[{{ site.author.email }}](mailto:{{ site.author.email }}).
