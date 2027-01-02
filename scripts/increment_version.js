import child_process from "child_process";
import fs from "fs";
import { resolve } from "path";
import semver from "semver";

const masterVersion = child_process
	.execSync("npm show @tonejs/midi version")
	.toString()
	.trim();

let version = masterVersion.split(".");
// increment the patch
version[2] = String(parseInt(version[2], 10) + 1);
// put it back in semver
version = version.join(".");

// write it to the package.json
const packageFile = resolve(import.meta.dirname, "../package.json");
const packageObj = JSON.parse(fs.readFileSync(packageFile, "utf-8"));

// if the package version is the latest, go with that one
if (semver.gt(packageObj.version, version)) {
	version = packageObj.version;
}

console.log(`incrementing to version ${version}`);
packageObj.version = version;
// only update package.json in CI
if (process.env.GITHUB_ACTIONS || process.env.CI) {
	fs.writeFileSync(packageFile, JSON.stringify(packageObj, undefined, "  "));
}
