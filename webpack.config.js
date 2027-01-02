import path from "path";

export default {
	context: import.meta.dirname,
	entry: {
		Midi: "./src/Midi.ts",
	},
	output: {
		path: path.resolve(import.meta.dirname, "build"),
		filename: "[name].js",
		libraryTarget: "umd",
		globalObject: "typeof self !== 'undefined' ? self : this",
		clean: true,
	},
	resolve: {
		extensions: [".ts", ".js"],
		extensionAlias: {
			".js": [".js", ".ts"],
		},
	},
	module: {
		rules: [
			{
				test: /\.ts$/,
				use: {
					loader: "ts-loader",
					options: {
						compilerOptions: {
							declaration: false,
						},
					},
				},
				exclude: /(node_modules)/,
			},
		],
	},
	devtool: "source-map",
};
