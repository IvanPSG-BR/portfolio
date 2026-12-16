export LANG=pt_BR.UTF-8
export LC_ALL=pt_BR.UTF-8
export SRV="$HOME/services"
export SCR="$HOME/scripts"
export PROJ="$HOME/projects"
export TERMUX_PATH="/host/termux-files"

# utils
alias upd="sudo apt update && sudo apt upgrade -y"
alias nano="micro"
alias cls="clear"
alias rcc="micro ~/.bashrc"
alias rcr="source ~/.bashrc"
alias ..="cd .."
alias lsa="ls -a"
alias lsl="ls -l"
alias la="ls -la"
alias to-services="cd $SRV"
alias to-scripts="cd $SCR"

curl-get() {
	curl -fsSLO $1
}
curl-run() {
	curl -fsSL $1 | bash
}

# runit
alias sv-ls="sv status /etc/service/* | grep -E '(^|:)run:' | sed -E 's/[[:space:]]*;.*$//'"
alias sv-lsa="sv status /etc/service/* | sed -E 's/[[:space:]]*;.*$//'"

sv-ls

sv-create() {
	while (( $# )); do
		case $1 in
			--name=* | -n=*) 
				(( ++name_number ))
				(( name_number > 1 )) && die "repeated option: $1"
				name=${1#*=}
				[[ -z $name ]] && die "invalid option: $1"
				filepath=$2
				args=$3
				;;
			-*) die "unknown option: $1" ;;
			*)
			filepath=$1
			args=$2
			name=${1##*/}
			;;
		esac
		shift
	done
	
	mkdir -p /etc/service/$name
	mkdir -p /etc/service/$name/log /var/log/$name
	
	cat > /etc/service/$name/run <<EOF
#!/bin/sh
exec 2>&1
exec $filepath $args
EOF

	cat > /etc/service/$name/log/run <<EOF
#!/bin/sh
exec svlogd -tt /var/log/$name
EOF

	chmod +x /etc/service/$name/run /etc/service/$name/log/run
}

# pyenv
export PYENV_ROOT="$HOME/.pyenv"
[[ -d $PYENV_ROOT/bin ]] && export PATH="$PYENV_ROOT/bin:$PATH"
eval "$(pyenv init - bash)"
[ -s "$PYENV_ROOT/completions/pyenv.bash" ] && \. "$PYENV_ROOT/completions/pyenv.bash"

# Added by Antigravity CLI installer
export PATH="/root/.local/bin:$PATH"

# deno
. "/root/.deno/env"
source /usr/local/etc/bash_completion.d/deno.bash
alias npm="deno"
alias npx="deno x"

# cargo
. "$HOME/.cargo/env"

# opencode
export PATH=/root/.opencode/bin:$PATH

# bun
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"
