const path = require('path')

module.exports = {
	context : __dirname,
	entry : {
		Midi : './src/Midi.ts',
	},
	output : {
		path : path.resolve(__dirname, 'build'),
		filename : '[name].js',
		libraryTarget : 'umd',
		globalObject: "typeof self !== 'undefined' ? self : this",
		clean: true
	},
	resolve : {
		extensions: ['.ts', '.js']
	},
	module : {
		rules : [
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
			}
		]
	},
	devtool: 'source-map'
}
