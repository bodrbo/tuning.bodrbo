#!/bin/sh
set -eu

project_root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
build_stamp=$(date '+%Y%m%d-%H%M%S')
release_root="$project_root/release"
build_dir="$release_root/tuning-bodrbo-$build_stamp"
archive_path="$release_root/tuning-bodrbo-beget-$build_stamp.zip"

mkdir -p "$build_dir/assets" "$release_root"

cp "$project_root/index.html" "$build_dir/"
cp "$project_root/projects.html" "$build_dir/"
cp "$project_root/projects.php" "$build_dir/"
cp "$project_root/project.html" "$build_dir/"
cp "$project_root/project.php" "$build_dir/"
cp "$project_root/motors.html" "$build_dir/"
cp "$project_root/boats.html" "$build_dir/"
cp "$project_root/winter-storage.html" "$build_dir/"
cp "$project_root/boat-gx-maran.html" "$build_dir/"
cp "$project_root/boat-rs-maran.html" "$build_dir/"
cp "$project_root/boat-x-maran.html" "$build_dir/"
cp "$project_root/boat-fx-maran.html" "$build_dir/"
cp "$project_root/motor.php" "$build_dir/"
cp "$project_root/privacy.html" "$build_dir/"
cp "$project_root/404.html" "$build_dir/"
cp "$project_root/styles.css" "$build_dir/"
cp "$project_root/new-year.css" "$build_dir/"
cp "$project_root/new-year.js" "$build_dir/"
cp "$project_root/script.js" "$build_dir/"
cp "$project_root/callback-widget.js" "$build_dir/"
cp "$project_root/callback-widget.css" "$build_dir/"
cp "$project_root/boat-model-search.js" "$build_dir/"
cp "$project_root/storage-calculator.js" "$build_dir/"
cp "$project_root/motors.js" "$build_dir/"
cp "$project_root/motor-page.js" "$build_dir/"
cp "$project_root/submit-request.php" "$build_dir/"
cp "$project_root/boat-catalog-search.php" "$build_dir/"
cp "$project_root/marine-rocket-catalog.php" "$build_dir/"
cp "$project_root/motor-sitemap.php" "$build_dir/"
cp "$project_root/integration-config.example.php" "$build_dir/"
cp "$project_root/projects-data.js" "$build_dir/"
cp "$project_root/project-page.js" "$build_dir/"
cp "$project_root/content-functions.php" "$build_dir/"
cp "$project_root/site-content.php" "$build_dir/"
cp "$project_root/video-functions.php" "$build_dir/"
cp "$project_root/video-blog.js" "$build_dir/"
cp "$project_root/video-blog.css" "$build_dir/"
cp "$project_root/admin-config.example.php" "$build_dir/"
cp "$project_root/robots.txt" "$build_dir/"
cp "$project_root/sitemap.xml" "$build_dir/"
cp "$project_root/sitemap.php" "$build_dir/"
cp "$project_root/.htaccess" "$build_dir/"
cp "$project_root/ADMIN-BEGET.md" "$build_dir/"

find "$project_root/assets" -maxdepth 1 -type f ! -name 'boatswain-face.png' -exec cp {} "$build_dir/assets/" \;
mkdir -p "$build_dir/assets/brand"
cp -R "$project_root/assets/brand/current" "$build_dir/assets/brand/"
cp -R "$project_root/assets/projects" "$build_dir/assets/"
cp -R "$project_root/assets/boats" "$build_dir/assets/"
cp -R "$project_root/assets/storage" "$build_dir/assets/"
cp -R "$project_root/assets/seasonal" "$build_dir/assets/"
cp -R "$project_root/assets/team" "$build_dir/assets/"
if [ -d "$project_root/assets/videos" ]; then cp -R "$project_root/assets/videos" "$build_dir/assets/"; fi
if [ -d "$project_root/assets/boat-guide" ]; then cp -R "$project_root/assets/boat-guide" "$build_dir/assets/"; fi
cp -R "$project_root/spravochnik" "$build_dir/"
cp -R "$project_root/admin" "$build_dir/"
cp -R "$project_root/content" "$build_dir/"

(cd "$build_dir" && zip -q -r "$archive_path" .)

printf '%s\n' "$build_dir"
printf '%s\n' "$archive_path"
